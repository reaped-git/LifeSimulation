import { Genome } from './genome.js';
import { config } from './config.js';
import { dist, rand, randInt } from './utils.js';

 // Класс Organism – основной агент симуляции
 // Обладает геномом, энергией, возрастом, состоянием (idle/hunting/fleeing)
 // Может передвигаться, есть, размножаться и умирать
export class Organism {
    constructor(x, y, genome, energy = 150) {
        this.genome = genome;
        this.x = x;
        this.y = y;
        this.angle = rand(0, 2 * Math.PI);
        this.energy = energy;
        this.age = 0;
        this.state = 'idle';        // idle, hunting, fleeing
        this.target = null;         // текущая цель (еда или другой организм)
        this.alive = true;
        this.size = genome.size;
    }

    // Принимает решение: выбрать цель (еду, жертву или хищника)
    // в зависимости от диеты и окружающей обстановки
    decideAction(world) {
        const vision = this.genome.visionRange;
        const diet = this.genome.diet;

        // Поиск ближайшей еды (если не хищник)
        let nearestFood = null;
        let nearestFoodDist = Infinity;
        if (diet !== 'carnivore') {
            const foods = world.getNearbyFood(this.x, this.y, vision);
            for (let f of foods) {
                const d = dist(this, f);
                if (d < nearestFoodDist) {
                    nearestFoodDist = d;
                    nearestFood = f;
                }
            }
        }

        // Поиск ближайшего организма (если не травоядный)
        let nearestOrg = null;
        let nearestOrgDist = Infinity;
        if (diet !== 'herbivore') {
            const orgs = world.getNearbyOrganisms(this.x, this.y, vision);
            for (let o of orgs) {
                if (o === this || !o.alive) continue;
                const d = dist(this, o);
                if (d < nearestOrgDist) {
                    nearestOrgDist = d;
                    nearestOrg = o;
                }
            }
        }

        // Выбор цели в зависимости от диеты
        if (diet === 'carnivore') {
            this.target = nearestOrg;
            this.state = nearestOrg ? 'hunting' : 'idle';
        } else if (diet === 'herbivore') {
            this.target = nearestFood;
            this.state = nearestFood ? 'hunting' : 'idle';
        } else { // omnivore
            if (nearestFoodDist < nearestOrgDist) {
                this.target = nearestFood;
                this.state = nearestFood ? 'hunting' : 'idle';
            } else {
                this.target = nearestOrg;
                this.state = nearestOrg ? 'hunting' : 'idle';
            }
        }

        // Если энергии мало, усиливаем охоту
        if (this.energy < 30 && this.target) {
            this.state = 'hunting';
        }

        // Реакция на хищников (убегание)
        if (diet !== 'carnivore') {
            const predators = world.getNearbyOrganisms(this.x, this.y, vision * 0.7)
                .filter(o => o !== this && o.alive && o.genome.diet === 'carnivore' && o.genome.aggressiveness > 0.5);
            if (predators.length > 0) {
                const nearestPred = predators.reduce((a, b) => dist(this, a) < dist(this, b) ? a : b);
                this.target = nearestPred;
                this.state = 'fleeing';
            }
        }
    }

    // Перемещение в направлении цели (или случайное блуждание).
    move() {
        const speed = this.genome.speed * (1 - (this.size - 20) / 100);
        if (this.target) {
            const dx = this.target.x - this.x;
            const dy = this.target.y - this.y;
            const angleToTarget = Math.atan2(dy, dx);
            if (this.state === 'fleeing') {
                this.angle = angleToTarget + Math.PI;
            } else {
                this.angle = angleToTarget;
            }
        } else {
            this.angle += rand(-0.2, 0.2);
        }
        this.x += Math.cos(this.angle) * speed;
        this.y += Math.sin(this.angle) * speed;
    }

    // Попытка съесть цель (если достигли).
    // Возвращает true, если съели.
    tryEat(world) {
        if (!this.target) return false;
        const targetIsOrganism = this.target.constructor === Organism;
        const d = dist(this, this.target);
        const threshold = this.size + (targetIsOrganism ? this.target.size : 10);
        if (d < threshold) {
            if (targetIsOrganism) {
                // Хищник должен быть больше жертвы
                if (this.size <= this.target.size) {
                    this.target = null;
                    this.state = 'idle';
                    return false;
                }
                if (this.target.alive) {
                    this.energy += this.target.energy * 0.7;
                    this.target.die();
                    this.target = null;
                    this.state = 'idle';
                    return true;
                }
            } else {
                // Еда (растение)
                if (!this.target.eaten) {
                    this.energy += this.target.energy;
                    this.target.eaten = true;
                    this.target = null;
                    this.state = 'idle';
                    return true;
                }
            }
        }
        return false;
    }

    // Размножение: если энергии достаточно, создаёт потомков с мутациями.
    // Возвращает массив новых организмов
    reproduce() {
        if (this.energy > config.repro_threshold && this.age > 10) {
            const parentKeep = config.parent_keep;
            const numOffspring = randInt(1, this.genome.maxOffspring);
            const totalToSplit = this.energy - parentKeep;
            const energyEach = totalToSplit / numOffspring;
            if (energyEach < 20) return [];

            this.energy = parentKeep;
            const children = [];
            for (let i = 0; i < numOffspring; i++) {
                const childGenome = this.genome.mutate();
                const child = new Organism(
                    this.x + rand(-15, 15),
                    this.y + rand(-15, 15),
                    childGenome,
                    energyEach
                );
                children.push(child);
            }
            return children;
        }
        return [];
    }

    // Смерть организма.
    die() {
        this.alive = false;
        this.energy = 0;
    }

    // Основной шаг обновления: трата энергии, принятие решения, движение, еда.
    update(world) {
        if (!this.alive) return;

        this.age++;
        this.energy -= this.genome.metabolism;
        if (this.energy <= 0) {
            this.die();
            return;
        }

        this.decideAction(world);
        this.move();
        this.tryEat(world);
        world.wrapPosition(this);
    }

    // Отрисовка организма (тело, глаз, полоска энергии, возрастной ореол).
    draw(ctx) {
        if (!this.alive) return;
        const size = this.size;
        // Тело
        ctx.beginPath();
        ctx.arc(this.x, this.y, size, 0, 2 * Math.PI);
        ctx.fillStyle = this.genome.color;
        ctx.fill();
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Глаз (показывает направление и диету)
        const eyeX = this.x + Math.cos(this.angle) * size * 0.6;
        const eyeY = this.y + Math.sin(this.angle) * size * 0.6;
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, size * 0.25, 0, 2 * Math.PI);
        if (this.genome.diet === 'herbivore') ctx.fillStyle = '#00cc00';
        else if (this.genome.diet === 'carnivore') ctx.fillStyle = '#ff0000';
        else ctx.fillStyle = '#ffaa00';
        ctx.fill();

        // Полоска энергии
        const barWidth = size * 0.7;
        const barHeight = 3;
        const barX = this.x - barWidth / 2;
        const barY = this.y - size - 6;
        ctx.fillStyle = '#222';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        const health = Math.min(1, this.energy / 150);
        ctx.fillStyle = health > 0.6 ? 'lime' : 'red';
        ctx.fillRect(barX, barY, barWidth * health, barHeight);

        // Ореол у старых особей (возраст > 100)
        if (this.age > 100) {
            ctx.fillStyle = 'rgba(255,255,0,0.3)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, size * 0.8, 0, 2 * Math.PI);
            ctx.fill();
        }
    }
}