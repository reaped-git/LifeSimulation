// Случайное число в диапазоне [min, max)
export function rand(min, max) {
    return Math.random() * (max - min) + min;
}

// Случайное целое число в диапазоне [min, max]
export function randInt(min, max) {
    return Math.floor(rand(min, max + 1));
}

// Расстояние между двумя объектами, имеющими поля x и y
export function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// Квадрат расстояния между точками (для оптимизации)
export function dist2(x1, y1, x2, y2) {
    return (x1 - x2) ** 2 + (y1 - y2) ** 2;
}