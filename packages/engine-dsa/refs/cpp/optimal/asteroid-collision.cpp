vector<int> solve(vector<int>& asteroids) {
    vector<int> stack;
    for (int a : asteroids) {
        bool alive = true;
        while (alive && a < 0 && !stack.empty() && stack.back() > 0) {
            int top = stack.back();
            if (top < -a) stack.pop_back();
            else if (top == -a) { stack.pop_back(); alive = false; }
            else alive = false;
        }
        if (alive) stack.push_back(a);
    }
    return stack;
}
