import java.util.*;

class LNodeS {
    int val;
    LNodeS next;

    LNodeS(int val, LNodeS next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    private LNodeS build(List<Integer> values) {
        LNodeS head = null;
        for (int i = values.size() - 1; i >= 0; i--) head = new LNodeS(values.get(i), head);
        return head;
    }

    private int clamp(int i, int n) {
        return i < 0 ? Math.max(n + i, 0) : Math.min(i, n);
    }

    public int[] solve(int[] values, int k) {
        List<Integer> input = new ArrayList<>();
        for (int v : values) input.add(v);
        List<Integer> arr = new ArrayList<>();
        for (LNodeS cur = build(input); cur != null; cur = cur.next) arr.add(cur.val);
        int at = clamp(k - 1, arr.size());
        if (at < arr.size()) arr.remove(at);
        List<Integer> out = new ArrayList<>();
        for (LNodeS cur = build(arr); cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
