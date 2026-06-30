import { rand, randInt } from './utils.js';

// Класс Genome – содержит все наследуемые параметры организма.
// Поддерживает мутацию и кроссовер (скрещивание).
export class Genome {
    constructor({
        speed = 1.0,
        metabolism = 0.1,
        size = 20,
        visionRange = 100,
        diet = 'herbivore',
        maxOffspring = 2,
        mutationRate = 0.1,
        color = '#88aaff',
        aggressiveness = 0.5
    } = {}) {
        this.speed = speed;               // скорость передвижения
        this.metabolism = metabolism;     // расход энергии за тик
        this.size = size;                 // размер (влияет на поедание)
        this.visionRange = visionRange;   // дальность зрения
        this.diet = diet;                 // 'herbivore', 'carnivore', 'omnivore'
        this.maxOffspring = maxOffspring; // макс. число потомков за раз
        this.mutationRate = mutationRate; // вероятность мутации каждого гена
        this.color = color;               // цвет тела
        this.aggressiveness = aggressiveness; // агрессивность (для хищников)
    }

    // Создаёт копию генома с мутациями.
    mutate() {
        // Вспомогательная функция для мутации числового параметра
        const mut = (val, min, max, step = 0.1) => {
            if (Math.random() < this.mutationRate) {
                let newVal = val + rand(-step, step);
                return Math.max(min, Math.min(max, newVal));
            }
            return val;
        };

        const mutInt = (val, min, max) => {
            if (Math.random() < this.mutationRate) {
                let newVal = val + randInt(-1, 1);
                return Math.max(min, Math.min(max, newVal));
            }
            return val;
        };

        const mutColor = (color) => {
            if (Math.random() < this.mutationRate) {
                const [r, g, b] = color.match(/\d+/g).map(Number);
                const nr = Math.min(255, Math.max(0, r + randInt(-20, 20)));
                const ng = Math.min(255, Math.max(0, g + randInt(-20, 20)));
                const nb = Math.min(255, Math.max(0, b + randInt(-20, 20)));
                return `rgb(${nr},${ng},${nb})`;
            }
            return color;
        };

        const diets = ['herbivore', 'carnivore', 'omnivore'];
        let newDiet = this.diet;
        if (Math.random() < 0.05) {
            newDiet = diets[randInt(0, 2)];
        }

        return new Genome({
            speed: mut(this.speed, 0.2, 5.0, 0.2),
            metabolism: mut(this.metabolism, 0.02, 0.5, 0.02),
            size: mut(this.size, 10, 40, 2),
            visionRange: mut(this.visionRange, 30, 250, 10),
            diet: newDiet,
            maxOffspring: mutInt(this.maxOffspring, 1, 4),
            mutationRate: mut(this.mutationRate, 0.01, 0.3, 0.01),
            color: mutColor(this.color),
            aggressiveness: mut(this.aggressiveness, 0.0, 1.0, 0.05)
        });
    }

    // Скрещивание двух геномов (усреднение параметров).
    crossover(other) {
        const pick = (a, b) => Math.random() < 0.5 ? a : b;
        return new Genome({
            speed: (this.speed + other.speed) / 2,
            metabolism: (this.metabolism + other.metabolism) / 2,
            size: (this.size + other.size) / 2,
            visionRange: (this.visionRange + other.visionRange) / 2,
            diet: pick(this.diet, other.diet),
            maxOffspring: Math.round((this.maxOffspring + other.maxOffspring) / 2),
            mutationRate: (this.mutationRate + other.mutationRate) / 2,
            color: pick(this.color, other.color),
            aggressiveness: (this.aggressiveness + other.aggressiveness) / 2
        });
    }
}