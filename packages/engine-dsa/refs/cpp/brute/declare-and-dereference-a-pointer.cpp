int solve(int a) {
    string names[3] = { "x", "y", "a" };
    int memory[3] = { 0, 0, a };
    int* p = nullptr;
    for (int addr = 0; addr < 3; addr++) if (names[addr] == "a") p = &memory[addr];
    return *p;
}
