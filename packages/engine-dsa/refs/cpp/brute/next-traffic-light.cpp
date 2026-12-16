string solve(int current) {
    vector<string> names = {"Red", "Yellow", "Green"};
    int cycle[3] = {0, 2, 1};
    int pos = 0;
    while (cycle[pos] != current) pos++;
    int next = cycle[(pos + 1) % 3];
    return names[next];
}
