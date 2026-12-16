class Solution {
    vector<char> letters;
    vector<long long> counts;
    size_t g = 0;
public:
    Solution(string& compressed) {
        size_t i = 0, n = compressed.size();
        while (i < n) {
            char ch = compressed[i++];
            long long count = 0;
            while (i < n && compressed[i] >= '0' && compressed[i] <= '9') count = count * 10 + (compressed[i++] - '0');
            letters.push_back(ch);
            counts.push_back(count);
        }
    }
    string next() {
        if (g >= letters.size()) return " ";
        char ch = letters[g];
        if (--counts[g] == 0) g++;
        return string(1, ch);
    }
    bool hasNext() {
        return g < letters.size();
    }
};
