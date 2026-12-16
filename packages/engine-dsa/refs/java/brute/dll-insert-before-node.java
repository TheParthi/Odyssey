import java.util.*;

class DNode {
    int val;
    DNode prev, next;

    DNode(int val, DNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    private DNode build(List<Integer> vals) {
        DNode head = null;
        for (int i = vals.size() - 1; i >= 0; i--) {
            DNode node = new DNode(vals.get(i), head);
            if (head != null) head.prev = node;
            head = node;
        }
        return head;
    }

    public int[] solve(int[] values, int pos, int x) {
        List<Integer> vals = new ArrayList<>();
        for (int v : values) vals.add(v);
        DNode head = build(vals);
        List<Integer> arr = new ArrayList<>();
        for (DNode cur = head; cur != null; cur = cur.next) arr.add(cur.val);
        arr.add(pos - 1, x);
        head = build(arr);
        DNode last = null;
        for (DNode cur = head; cur != null; cur = cur.next) last = cur;
        List<Integer> out = new ArrayList<>();
        for (DNode cur = last; cur != null; cur = cur.prev) out.add(cur.val);
        Collections.reverse(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
