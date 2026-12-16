string solve(int A, int B) {
    int pair[2] = {A, B};
    sort(pair, pair + 2);
    if (pair[0] == pair[1]) return "Equal";
    return to_string(pair[1]);
}
