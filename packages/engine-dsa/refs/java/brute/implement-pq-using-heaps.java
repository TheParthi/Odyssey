import java.util.*;

class Solution {
    private final List<Integer> items = new ArrayList<>();

    public Solution() {
    }

    private int best() {
        int at = 0;
        for (int k = 1; k < items.size(); k++) if (items.get(k) > items.get(at)) at = k;
        return at;
    }

    public void push(int a1) {
        items.add(a1);
    }

    public int top() {
        return items.get(best());
    }

    public void pop() {
        items.remove(best());
    }

    public boolean empty() {
        return items.isEmpty();
    }
}
