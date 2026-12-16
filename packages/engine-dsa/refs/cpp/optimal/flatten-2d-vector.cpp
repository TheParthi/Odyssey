class Solution {
    vector<vector<int>> vec;
    size_t row = 0, col = 0;

    void skipEmpty() {
        while (row < vec.size() && col == vec[row].size()) {
            row++;
            col = 0;
        }
    }

public:
    Solution(vector<vector<int>>& vec) : vec(vec) {}

    int next() {
        skipEmpty();
        return vec[row][col++];
    }

    bool hasNext() {
        skipEmpty();
        return row < vec.size();
    }
};
