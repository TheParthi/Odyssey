string solve(int N) {
    long long left = llabs((long long)N);
    while (left >= 2) left -= 2;
    return left == 0 ? "Even" : "Odd";
}
