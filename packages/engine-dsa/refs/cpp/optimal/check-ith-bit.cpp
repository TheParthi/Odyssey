bool solve(int n, int i) {
    unsigned int mask = 1u << (i & 31);
    return (n & mask) != 0;
}
