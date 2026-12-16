int solve(int n) {
    int seen = 0;
    int k = 0;
    while (seen < n) {
        k++;
        if (to_string(k).find('9') == string::npos) seen++;
    }
    return k;
}
