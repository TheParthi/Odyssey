vector<long long> solve(vector<long long>& nums) {
    long long ones = 0, twos = 0;
    for (long long x : nums) {
        ones = (ones ^ x) & ~twos;
        twos = (twos ^ x) & ~ones;
    }
    long long m = ones | twos;
    long long d = m & -m;
    long long a1 = 0, b1 = 0, a0 = 0, b0 = 0;
    for (long long x : nums) {
        if ((x & d) != 0) {
            a1 = (a1 ^ x) & ~b1;
            b1 = (b1 ^ x) & ~a1;
        } else {
            a0 = (a0 ^ x) & ~b0;
            b0 = (b0 ^ x) & ~a0;
        }
    }
    return {a1 | a0, b1 | b0};
}
