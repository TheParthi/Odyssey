vector<int> solve(int r, int l, int b) {
    long long hundredths = 0;
    for (int row = 0; row < r; row++) hundredths += 314LL * r;
    long long circle = hundredths / 100;
    long long rect = 0;
    for (int col = 0; col < b; col++) rect += l;
    return {(int)circle, (int)rect};
}
