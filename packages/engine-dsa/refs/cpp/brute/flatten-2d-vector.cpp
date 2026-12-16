class Solution {
    vector<int> items;
    size_t pos = 0;

public:
    Solution(vector<vector<int>>& vec) {
        for (auto& row : vec) for (int x : row) items.push_back(x);
    }

    int next() {
        return items[pos++];
    }

    bool hasNext() {
        return pos < items.size();
    }
};
