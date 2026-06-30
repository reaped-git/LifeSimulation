// Класс Population – агрегирует данные об организмах определённой диеты.
export class Population {
    constructor(diet) {
        this.diet = diet;
        this.members = [];
        this.generation = 0;
        this.stats = {
            avgSpeed: 0,
            avgMetabolism: 0,
            avgSize: 0,
            avgVision: 0,
            avgEnergy: 0,
            count: 0
        };
    }

    // Обновляет статистику на основе переданного списка всех организмов.
    update(organisms) {
        this.members = organisms.filter(o => o.alive && o.genome.diet === this.diet);
        const n = this.members.length;
        if (n === 0) {
            this.stats.count = 0;
            return;
        }
        const total = (prop) => this.members.reduce((sum, o) => sum + o.genome[prop], 0);
        this.stats.count = n;
        this.stats.avgSpeed = total('speed') / n;
        this.stats.avgMetabolism = total('metabolism') / n;
        this.stats.avgSize = total('size') / n;
        this.stats.avgVision = total('visionRange') / n;
        this.stats.avgEnergy = this.members.reduce((s, o) => s + o.energy, 0) / n;
        this.generation++;
    }

    // Отрисовка статистики на канвасе.
    drawStats(ctx, x, y) {
        ctx.fillStyle = 'white';
        ctx.font = '14px monospace';
        ctx.fillText(`${this.diet}: ${this.stats.count}`, x, y);
        if (this.stats.count > 0) {
            ctx.fillText(`  speed:${this.stats.avgSpeed.toFixed(2)}`, x, y + 18);
            ctx.fillText(`  size:${this.stats.avgSize.toFixed(0)}`, x, y + 36);
            ctx.fillText(`  energy:${this.stats.avgEnergy.toFixed(0)}`, x, y + 54);
        }
    }
}