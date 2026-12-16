int solve(int low, int high) {
    long long count = (long long)high - low + 1;
    return (int)(((long long)low + high) * count / 2);
}
