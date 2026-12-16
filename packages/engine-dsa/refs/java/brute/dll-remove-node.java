import java.util.*;

class LNodeD {
    int val;
    LNodeD prev, next;

    LNodeD(int val, LNodeD next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    private LNodeD build(List<Integer> values) {
        LNodeD head = null;
        for (int i = values.size() - 1; i >= 0; i--) {
            LNodeD node = new LNodeD(values.get(i), head);
            if (head != null) head.prev = node;
            head = node;
        }
        return head;
    }

    private int clamp(int i, int n) {
        return i < 0 ? Math.max(n + i, 0) : Math.min(i, n);
    }

    public int[] solve(int[] values, int pos) {
        List<Integer> input = new ArrayList<>();
        for (int v : values) input.add(v);
        List<Integer> arr = new ArrayList<>();
        for (LNodeD cur = build(input); cur != null; cur = cur.next) arr.add(cur.val);
        int at = clamp(pos - 1, arr.size());
        if (at < arr.size()) arr.remove(at);
        LNodeD last = null;
        for (LNodeD cur = build(arr); cur != null; cur = cur.next) last = cur;
        List<Integer> out = new ArrayList<>();
        for (LNodeD cur = last; cur != null; cur = cur.prev) out.add(cur.val);
        Collections.reverse(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
