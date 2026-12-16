import java.util.*;

class DNode {
    int val;
    DNode prev, next;
    DNode(int val) { this.val = val; }
}

class Solution {
    public int[] solve(int[] values, int x, int k) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i]);
            node.next = head;
            if (head != null) head.prev = node;
            head = node;
        }
        DNode cur = head;
        for (int s = 1; s < k; s++) cur = cur.next;
        DNode node = new DNode(x);
        node.prev = cur.prev;
        node.next = cur;
        if (cur.prev != null) cur.prev.next = node;
        else head = node;
        cur.prev = node;
        List<Integer> out = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
