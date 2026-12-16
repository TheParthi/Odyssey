static int grundySRB(int m) {
    if (m == 1) return 0;
    if (m == 2) return 1;
    return (grundySRB(m - 2) + 1) ^ (grundySRB(m - 1) + 1);
}

bool solve(int n) { return grundySRB(n) != 0; }
