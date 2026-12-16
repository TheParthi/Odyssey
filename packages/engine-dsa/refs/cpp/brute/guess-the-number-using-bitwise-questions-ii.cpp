struct BitJudge {
    int n;
    int commonBits(int num) {
        int same = 6 - __builtin_popcount((unsigned)(n ^ num));
        n ^= num;
        return same;
    }
};

int solve(int secret) {
    BitJudge judge{secret};
    for (int c = 0; c < 64; c++) {
        int hits = judge.commonBits(c);
        judge.commonBits(c);
        if (hits == 6) return c;
    }
    return -1;
}
