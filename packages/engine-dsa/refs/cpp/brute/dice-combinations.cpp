int diceWays(int rest) {
    if (rest == 0) return 1;
    int count = 0;
    for (int face = 1; face <= min(6, rest); face++) {
        count = (count + diceWays(rest - face)) % 1000000007;
    }
    return count;
}

int solve(int n) {
    return diceWays(n);
}
