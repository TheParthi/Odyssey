string solve(int a, int b, int c, int d) {
    int num = a * d + c * b;
    int den = b * d;
    int g = min(num, den);
    while (num % g != 0 || den % g != 0) g--;
    return to_string(num / g) + "/" + to_string(den / g);
}
