import { config } from './config.js';
import { rand } from './utils.js';

// Класс Food – представляет источник энергии для травоядных.
// Обладает энергией, которая постепенно убывает (decay).
export class Food {
    constructor(x, y, energy = config.food_energy) {
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.energy = energy;          // текущая энергия
        this.eaten = false;            // флаг, съедена ли
        this.decayRate = 0.001;        // скорость потери энергии
    }

    // Обновление состояния: уменьшаем энергию до минимума 5.
    update() {
        if (this.energy > 5) {
            this.energy -= this.decayRate;
        }
    }

    // Отрисовка на канвасе.
    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, 2 * Math.PI);
        ctx.fillStyle = '#228B22';      // зелёный
        ctx.fill();
        // Подсветка в зависимости от оставшейся энергии
        const bright = Math.min(1, this.energy / 50);
        ctx.fillStyle = `rgba(255,255,200,${0.3 * bright})`;
        ctx.fill();
    }
}