class Solution {
    vector<int> items;

public:
    Solution() {
    }

    bool insert(int a1) {
        if (find(items.begin(), items.end(), a1) != items.end()) return false;
        items.push_back(a1);
        return true;
    }

    int random(int a1) {
        int i = (int)((long long)a1 * (long long)items.size() / 100);
        return items[i];
    }

    bool remove(int a1) {
        auto it = find(items.begin(), items.end(), a1);
        if (it == items.end()) return false;
        size_t at = it - items.begin();
        int last = items.back();
        items.pop_back();
        if (at < items.size()) items[at] = last;
        return true;
    }
};
