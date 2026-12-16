static bool nimMemoWin(vector<int>& state, map<vector<int>, bool>& memo) {
    vector<int> key = state;
    sort(key.begin(), key.end());
    auto it = memo.find(key);
    if (it != memo.end()) return it->second;
    bool result = false;
    for (size_t i = 0; i < state.size() && !result; i++) {
        for (int take = 1; take <= state[i] && !result; take++) {
            state[i] -= take;
            bool next = nimMemoWin(state, memo);
            state[i] += take;
            if (!next) result = true;
        }
    }
    memo[key] = result;
    return result;
}

bool solve(vector<int>& piles) {
    vector<int> state = piles;
    map<vector<int>, bool> memo;
    return nimMemoWin(state, memo);
}
