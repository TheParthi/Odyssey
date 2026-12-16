int solve(string& directions) {
    int total = 0, n = directions.size();
    for (int i = 0; i < n; i++) {
        char d = directions[i];
        if (d == 'R') {
            for (int j = i + 1; j < n; j++) if (directions[j] != 'R') { total++; break; }
        } else if (d == 'L') {
            for (int j = i - 1; j >= 0; j--) if (directions[j] != 'L') { total++; break; }
        }
    }
    return total;
}
