class Solution {
public:
    Solution(int max) {
        for (int n = 0; n < max; n++) free_.push_back(n);
    }

    int get() {
        if (free_.empty()) return -1;
        int n = free_.front();
        free_.erase(free_.begin());
        return n;
    }

    void release(int a1) {
        if (!contains(a1)) free_.push_back(a1);
    }

    bool check(int a1) {
        return contains(a1);
    }

private:
    vector<int> free_;

    bool contains(int num) {
        for (int n : free_) {
            if (n == num) return true;
        }
        return false;
    }
};
