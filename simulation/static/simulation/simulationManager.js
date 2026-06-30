import { config } from './config.js';
import { World } from './world.js';
import { Organism } from './organism.js';
import { Genome } from './genome.js';
import { Population } from './population.js';
import { rand, randInt } from './utils.js';

// SimulationManager – управляет всем процессом
export class SimulationManager {
    constructor() {
        this.canvas = document.getElementById('simCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.world = new World(this.canvas.width, this.canvas.height);
        this.organisms = [];
        this.populations = [];
        this.animationId = null;
        this.isRunning = false;

        this.bindUI();
        this.fetchConfigAndStart();

        window.addEventListener('resize', () => this.resizeCanvas());
    }

    // Подгоняет размер холста под родительский контейнер.
    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        if (this.world) {
            this.world.width = this.canvas.width;
            this.world.height = this.canvas.height;
        }
    }

    // Инициализация симуляции: создание мира, еды и начальной популяции.
    initSimulation() {
        this.resizeCanvas();
        this.world = new World(this.canvas.width, this.canvas.height);
        this.world.spawnFood(config.food_amount);
        this.organisms = [];
        for (let i = 0; i < 10; i++) {
            const genome = new Genome({
                speed: config.cell_speed * rand(0.8, 1.2),
                metabolism: rand(0.05, config.metabolism_max),
                size: rand(15, 25),
                visionRange: rand(60, 150),
                diet: ['herbivore', 'carnivore', 'omnivore'][randInt(0, 2)],
                maxOffspring: randInt(1, config.max_offspring),
                color: `rgb(${randInt(50,255)},${randInt(50,255)},${randInt(50,255)})`,
                aggressiveness: rand(0.2, 0.8)
            });
            const org = new Organism(
                rand(50, this.canvas.width - 50),
                rand(50, this.canvas.height - 50),
                genome,
                150
            );
            this.organisms.push(org);
        }
        this.world.setOrganisms(this.organisms);
        this.populations = ['herbivore', 'carnivore', 'omnivore'].map(d => new Population(d));
    }

    // Один шаг симуляции: обновление организмов, поедание, размножение, поддержание еды.
    update() {
        // Обновляем каждый организм
        for (let org of this.organisms) {
            if (org.alive) org.update(this.world);
        }

        // Хищничество (дополнительная проверка, т.к. tryEat уже обрабатывает поедание)
        for (let i = 0; i < this.organisms.length; i++) {
            const predator = this.organisms[i];
            if (!predator.alive) continue;
            if (predator.genome.diet === 'herbivore') continue;
            for (let j = 0; j < this.organisms.length; j++) {
                if (i === j) continue;
                const prey = this.organisms[j];
                if (!prey.alive) continue;
                if (predator.size <= prey.size) continue;
                const d = Math.hypot(predator.x - prey.x, predator.y - prey.y);
                if (d < predator.size + prey.size) {
                    predator.energy += prey.energy * 0.6;
                    prey.die();
                    break;
                }
            }
        }

        // Травоядные и всеядные едят растения
        for (let org of this.organisms) {
            if (!org.alive || org.genome.diet === 'carnivore') continue;
            for (let f of this.world.foods) {
                if (f.eaten) continue;
                const d = Math.hypot(org.x - f.x, org.y - f.y);
                if (d < org.size + f.radius) {
                    org.energy += f.energy;
                    f.eaten = true;
                    break;
                }
            }
        }

        // Удаляем мёртвых
        this.organisms = this.organisms.filter(o => o.alive);
        this.world.setOrganisms(this.organisms);

        // Размножение
        const newOrgs = [];
        for (let org of this.organisms) {
            const children = org.reproduce();
            if (children.length > 0) {
                newOrgs.push(...children);
            }
        }
        this.organisms.push(...newOrgs);
        this.world.setOrganisms(this.organisms);

        // Обновляем еду
        this.world.updateFood();
        this.world.maintainFood(config.food_amount);
    }

    // Отрисовка всего на канвасе.
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.world.draw(this.ctx);
        for (let org of this.organisms) {
            org.draw(this.ctx);
        }
        // Статистика
        const statsX = 20;
        let statsY = 30;
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px sans-serif';
        this.ctx.fillText(`Organisms: ${this.organisms.length}`, statsX, statsY);
        statsY += 25;
        for (let pop of this.populations) {
            pop.update(this.organisms);
            pop.drawStats(this.ctx, statsX, statsY);
            statsY += 80;
        }
    }

    // Основной цикл (requestAnimationFrame).
    loop() {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        this.animationId = requestAnimationFrame(() => this.loop());
    }

    start() {
        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.isRunning = true;
        this.initSimulation();
        this.loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    restart() {
        this.stop();
        this.start();
    }

    // Привязка слайдеров и кнопок UI к событиям.
    bindUI() {
        const bind = (sliderId, displayId) => {
            const slider = document.getElementById(sliderId);
            const display = document.getElementById(displayId);
            if (slider && display) {
                slider.addEventListener('input', () => {
                    display.textContent = slider.value;
                });
            }
        };
        bind('speedSlider', 'speedValue');
        bind('foodSlider', 'foodValue');
        bind('foodEnergySlider', 'foodEnergyValue');
        bind('metabolismSlider', 'metabolismValue');
        bind('offspringSlider', 'offspringValue');
        bind('reproSlider', 'reproValue');
        bind('parentKeepSlider', 'parentKeepValue');

        document.getElementById('applyBtn').addEventListener('click', () => {
            config.cell_speed = parseFloat(document.getElementById('speedSlider').value);
            config.food_amount = parseInt(document.getElementById('foodSlider').value);
            config.food_energy = parseInt(document.getElementById('foodEnergySlider').value);
            config.metabolism_max = parseFloat(document.getElementById('metabolismSlider').value);
            config.max_offspring = parseInt(document.getElementById('offspringSlider').value);
            config.repro_threshold = parseInt(document.getElementById('reproSlider').value);
            config.parent_keep = parseInt(document.getElementById('parentKeepSlider').value);

            // Отправка на сервер (опционально)
            const params = new URLSearchParams();
            for (let key in config) {
                params.append(key, config[key]);
            }
            fetch('/api/config/update/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: params.toString()
            }).catch(err => console.warn('Config update failed', err));

            this.restart();
        });
    }

    // Загрузка конфигурации с сервера и запуск
    fetchConfigAndStart() {
        fetch('/api/config/')
            .then(response => response.json())
            .then(data => {
                for (let key in data) {
                    if (key in config) {
                        config[key] = data[key];
                    }
                }
                // Устанавливаем значения слайдеров
                const setSlider = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.value = val;
                    const display = document.getElementById(id.replace('Slider', 'Value'));
                    if (display) display.textContent = val;
                };
                setSlider('speedSlider', config.cell_speed);
                setSlider('foodSlider', config.food_amount);
                setSlider('foodEnergySlider', config.food_energy);
                setSlider('metabolismSlider', config.metabolism_max);
                setSlider('offspringSlider', config.max_offspring);
                setSlider('reproSlider', config.repro_threshold);
                setSlider('parentKeepSlider', config.parent_keep);
            })
            .catch(err => console.warn('Could not fetch config, using defaults.', err))
            .finally(() => {
                this.start();
            });
    }
}