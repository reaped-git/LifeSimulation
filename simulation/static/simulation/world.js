import { Food } from './food.js';
import { config } from './config.js';
import { rand, dist2 } from './utils.js';

// Класс World – контейнер для всех объектов симуляции
// Обеспечивает поиск ближайших объектов и поддержание количества еды
export class World {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.foods = [];
        this.organisms = [];
        this.obstacles = [];
    }

    setOrganisms(orgs) {
        this.organisms = orgs;
    }

    // Создаёт count штук еды в случайных местах
    spawnFood(count) {
        for (let i = 0; i < count; i++) {
            this.foods.push(new Food(
                rand(10, this.width - 10),
                rand(10, this.height - 10),
                config.food_energy
            ));
        }
    }

    // Поддерживает количество еды на уровне targetCount, удаляя съеденную и добавляя новую
    maintainFood(targetCount) {
        this.foods = this.foods.filter(f => !f.eaten && f.energy > 1);
        while (this.foods.length < targetCount) {
            this.spawnFood(1);
        }
    }

    updateFood() {
        for (let f of this.foods) {
            f.update();
        }
    }

    // Возвращает массив еды в радиусе radius от точки (x,y)
    getNearbyFood(x, y, radius) {
        return this.foods.filter(f => !f.eaten && dist2(x, y, f.x, f.y) < radius * radius);
    }

    // Возвращает массив живых организмов в радиусе radius.
    getNearbyOrganisms(x, y, radius) {
        return this.organisms.filter(o => o.alive && dist2(x, y, o.x, o.y) < radius * radius);
    }

    // Зацикливание координат (телепортация через границы)
    wrapPosition(entity) {
        if (entity.x < 0) entity.x = this.width;
        if (entity.x > this.width) entity.x = 0;
        if (entity.y < 0) entity.y = this.height;
        if (entity.y > this.height) entity.y = 0;
    }

    // Отрисовка еды (организмы рисуются отдельно)
    draw(ctx) {
        for (let f of this.foods) {
            f.draw(ctx);
        }
    }
}