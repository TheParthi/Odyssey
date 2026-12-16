class Solution {
    struct Order {
        int id;
        string type;
        int price;
        bool active;
    };
    vector<Order> orders;

public:
    Solution() {
    }

    void add(int a1, string& a2, int a3) {
        orders.push_back({a1, a2, a3, true});
    }

    vector<int> get(string& a1, int a2) {
        vector<int> ids;
        for (auto& o : orders) {
            if (o.active && o.type == a1 && o.price == a2) {
                ids.push_back(o.id);
            }
        }
        return ids;
    }

    void modify(int a1, int a2) {
        for (auto& o : orders) {
            if (o.id == a1) {
                o.price = a2;
            }
        }
    }

    void cancel(int a1) {
        for (auto& o : orders) {
            if (o.id == a1) {
                o.active = false;
            }
        }
    }
};
