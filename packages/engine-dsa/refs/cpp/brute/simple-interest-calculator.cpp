string solve(int P, int R, int Y) {
    long long cents = 0;
    for (int year = 1; year <= Y; year++) cents += (long long)P * R;
    long long whole = cents / 100;
    long long rest = cents % 100;
    return to_string(whole) + "." + (rest < 10 ? "0" : "") + to_string(rest);
}
