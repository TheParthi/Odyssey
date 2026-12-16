static bool nimCanWin(vector<int>& state) {
    for (size_t i = 0; i < state.size(); i++) {
        for (int take = 1; take <= state[i]; take++) {
            state[i] -= take;
            bool next = nimCanWin(state);
            state[i] += take;
            if (!next) return true;
        }
    }
    return false;
}

bool solve(vector<int>& piles) {
    vector<int> state = piles;
    return nimCanWin(state);
}
