long long solve(string& N) {
    long long value = 0;
    int L = N.size();
    for (int i = 0; i < L; i++) {
        long long digit = N[i] - '0';
        long long place = 1;
        for (int k = 0; k < L - 1 - i; k++) place *= 8;
        value += digit * place;
    }
    return value;
}
