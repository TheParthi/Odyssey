int solve(vector<vector<int>>& rooks) {
    int n = rooks.size(), moves = 0;
    for (int axis = 0; axis < 2; axis++) {
        vector<bool> used(n, false);
        for (int target = 0; target < n; target++) {
            int pick = -1;
            for (int i = 0; i < n; i++)
                if (!used[i] && (pick == -1 || rooks[i][axis] < rooks[pick][axis])) pick = i;
            used[pick] = true;
            moves += abs(rooks[pick][axis] - target);
        }
    }
    return moves;
}
