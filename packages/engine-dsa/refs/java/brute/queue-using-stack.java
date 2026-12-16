import java.util.*;

class Solution {
    private ArrayDeque<Integer> s = new ArrayDeque<>();
    private ArrayDeque<Integer> help = new ArrayDeque<>();

    public Solution() {
    }

    public void push(int x) {
        while (!s.isEmpty()) help.push(s.pop());
        s.push(x);
        while (!help.isEmpty()) s.push(help.pop());
    }

    public int peek() {
        return s.isEmpty() ? -1 : s.peek();
    }

    public int pop() {
        return s.isEmpty() ? -1 : s.pop();
    }

    public int size() {
        return s.size();
    }

    public boolean isEmpty() {
        return s.isEmpty();
    }
}
