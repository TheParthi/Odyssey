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
    public int[] solve(int[] values) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i], head);
            if (head != null) head.prev = node;
            head = node;
        }
        Deque<Integer> stack = new ArrayDeque<>();
        for (DNode cur = head; cur != null; cur = cur.next) stack.push(cur.val);
        for (DNode cur = head; cur != null; cur = cur.next) cur.val = stack.pop();
        DNode last = null;
        for (DNode cur = head; cur != null; cur = cur.next) last = cur;
        List<Integer> out = new ArrayList<>();
        for (DNode cur = last; cur != null; cur = cur.prev) out.add(cur.val);
        Collections.reverse(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
