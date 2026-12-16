class Solution {
    vector<int> items;
    unordered_map<int, int> where;
public:
    Solution() {
    }

    bool insert(int a1) {
        if (where.count(a1)) return false;
        where[a1] = items.size();
        items.push_back(a1);
        return true;
    }

    int random(int a1) {
        int i = (int)((long long)a1 * (long long)items.size() / 100);
        return items[i];
    }

    bool remove(int a1) {
        auto it = where.find(a1);
        if (it == where.end()) return false;
        int at = it->second;
        int last = items.back();
        items[at] = last;
        where[last] = at;
        items.pop_back();
        where.erase(a1);
        return true;
    }
};
