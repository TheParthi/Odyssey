string solve(int current) {
    const char* names[] = {"Red", "Yellow", "Green"};
    return names[(current + 2) % 3];
}
