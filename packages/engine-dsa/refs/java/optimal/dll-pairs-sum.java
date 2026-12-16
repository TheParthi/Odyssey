import java.util.*;

class DNode {
    int val;
    DNode prev, next;
    DNode(int val) { this.val = val; }
}

class Solution {
    static DNode build(int[] values) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i]);
            node.next = head;
            if (head != null) head.prev = node;
            head = node;
        }
        return head;
    }

    static int[] toArray(DNode head) {
        List<Integer> out = new ArrayList<>();
        for (DNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    public int[][] solve(int[] values, int target) {
        DNode head = build(values);
        List<int[]> pairs = new ArrayList<>();
        if (head == null) return new int[0][];
        DNode right = head;
        while (right.next != null) right = right.next;
        DNode left = head;
        while (left.val < right.val) {
            int sum = left.val + right.val;
            if (sum == target) {
                pairs.add(new int[]{left.val, right.val});
                left = left.next;
                right = right.prev;
            } else if (sum < target) {
                left = left.next;
            } else {
                right = right.prev;
            }
        }
        return pairs.toArray(new int[0][]);
    }
}
