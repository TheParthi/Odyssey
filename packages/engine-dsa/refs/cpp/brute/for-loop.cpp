int solve(int low, int high) {
    long long sum = 0;
    for (long long i = low; i <= high; i++) sum += i;
    return (int)sum;
}
