static long long bestKeys(int left, long long screen, long long buffer) {
    if (left == 0) return screen;
    long long most = bestKeys(left - 1, screen + 1, buffer);
    if (buffer > 0) most = max(most, bestKeys(left - 1, screen + buffer, buffer));
    if (left >= 2 && screen > 0) most = max(most, bestKeys(left - 2, screen, screen));
    return most;
}

int solve(int n) {
    return (int)bestKeys(n, 0, 0);
}
