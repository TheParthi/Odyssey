import java.util.*;

class Solution {
    private ArrayDeque<Integer> q = new ArrayDeque<>();
    private ArrayDeque<Integer> q2 = new ArrayDeque<>();

    public Solution() {
    }

    public void push(int x) {
        q.addLast(x);
    }

    private int take(boolean keep) {
        if (q.isEmpty()) return -1;
        while (q.size() > 1) q2.addLast(q.pollFirst());
        int last = q.pollFirst();
        if (keep) q2.addLast(last);
        ArrayDeque<Integer> t = q;
        q = q2;
        q2 = t;
        return last;
    }

    public int top() {
        return take(true);
    }

    public int pop() {
        return take(false);
    }

    public int size() {
        return q.size();
    }

    public boolean isEmpty() {
        return q.isEmpty();
    }
}
