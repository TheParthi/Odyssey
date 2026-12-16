class Solution {
    string chars;
    size_t pos = 0;

public:
    Solution(string& compressed) {
        size_t i = 0;
        size_t n = compressed.size();
        while (i < n) {
            char ch = compressed[i];
            i++;
            long long count = 0;
            while (i < n && compressed[i] >= '0' && compressed[i] <= '9') {
                count = count * 10 + (compressed[i] - '0');
                i++;
            }
            for (long long r = 0; r < count; r++) {
                chars.push_back(ch);
            }
        }
    }

    string next() {
        if (pos >= chars.size()) {
            return " ";
        }
        char ch = chars[pos];
        pos++;
        return string(1, ch);
    }

    bool hasNext() {
        return pos < chars.size();
    }
};
