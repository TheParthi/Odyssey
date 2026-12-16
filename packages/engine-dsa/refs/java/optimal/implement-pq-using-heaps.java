import java.util.*;

class Solution {
    private final List<Integer> h = new ArrayList<>();

    public Solution() {
    }

    public void push(int a1) {
        h.add(a1);
        int i = h.size() - 1;
        while (i > 0 && h.get((i - 1) / 2) < h.get(i)) {
            int p = (i - 1) / 2;
            Collections.swap(h, i, p);
            i = p;
        }
    }

    public int top() {
        return h.get(0);
    }

    public void pop() {
        h.set(0, h.get(h.size() - 1));
        h.remove(h.size() - 1);
        int j = 0;
        while (2 * j + 1 < h.size()) {
            int c = 2 * j + 1;
            if (c + 1 < h.size() && h.get(c + 1) > h.get(c)) c++;
            if (h.get(j) >= h.get(c)) break;
            Collections.swap(h, j, c);
            j = c;
        }
    }

    public boolean empty() {
        return h.isEmpty();
    }
}
