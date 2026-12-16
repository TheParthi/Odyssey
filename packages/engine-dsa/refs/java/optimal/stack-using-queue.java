import java.util.*;

class Solution {
    private final Deque<Integer> q = new ArrayDeque<>();

    public Solution() {
    }

    public void push(int x) {
        q.offer(x);
        for (int k = 1; k < q.size(); k++) q.offer(q.poll());
    }

    public int top() {
        return q.isEmpty() ? -1 : q.peek();
    }

    public int pop() {
        return q.isEmpty() ? -1 : q.poll();
    }

    public int size() {
        return q.size();
    }

    public boolean isEmpty() {
        return q.isEmpty();
    }
}
