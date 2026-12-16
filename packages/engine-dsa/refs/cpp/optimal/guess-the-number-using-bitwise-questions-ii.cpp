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
    int ans = 0;
    for (int i = 0; i < 6; i++) {
        int a = judge.commonBits(1 << i);
        int b = judge.commonBits(1 << i);
        if (a > b) ans |= 1 << i;
    }
    return ans;
}
