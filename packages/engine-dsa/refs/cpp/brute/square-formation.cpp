int squareCuts(int w, int h) {
    if (w == h) return 0;
    int best = w * h;
    for (int x = 1; 2 * x <= w; x++) best = min(best, 1 + squareCuts(x, h) + squareCuts(w - x, h));
    for (int y = 1; 2 * y <= h; y++) best = min(best, 1 + squareCuts(w, y) + squareCuts(w, h - y));
    return best;
}

int solve(int a, int b) {
    return squareCuts(a, b);
}
