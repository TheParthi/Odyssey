int solve(int k, int w, vector<int>& profits, vector<int>& capital) {
    vector<bool> done(profits.size(), false);
    int money = w;
    for (int round = 0; round < k; round++) {
        int pick = -1;
        for (int i = 0; i < (int)profits.size(); i++)
            if (!done[i] && capital[i] <= money && (pick == -1 || profits[i] > profits[pick])) pick = i;
        if (pick == -1) break;
        done[pick] = true;
        money += profits[pick];
    }
    return money;
}
