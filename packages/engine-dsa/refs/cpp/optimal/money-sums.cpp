vector<int> solve(int n, vector<int>& coins) {
    int total = 0;
    for (int c : coins) total += c;
    vector<char> can(total + 1, 0);
    can[0] = 1;
    int top = 0;
    for (int i = 0; i < n; i++) {
        top += coins[i];
        for (int s = top; s >= coins[i]; s--) if (can[s - coins[i]]) can[s] = 1;
    }
    vector<int> out;
    for (int s = 1; s <= total; s++) if (can[s]) out.push_back(s);
    return out;
}
