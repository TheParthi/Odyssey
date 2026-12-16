import java.util.*;

class LNode {
    int val;
    LNode next;

    LNode(int val, LNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    private LNode build(List<Integer> a) {
        LNode head = null;
        for (int i = a.size() - 1; i >= 0; i--) head = new LNode(a.get(i), head);
        return head;
    }

    public int[] solve(int[] a, int[] b) {
        List<Integer> la = new ArrayList<>(), lb = new ArrayList<>();
        for (int v : a) la.add(v);
        for (int v : b) lb.add(v);
        List<Integer> arr = new ArrayList<>();
        for (LNode cur = build(la); cur != null; cur = cur.next) arr.add(cur.val);
        for (LNode cur = build(lb); cur != null; cur = cur.next) arr.add(cur.val);
        Collections.sort(arr);
        List<Integer> out = new ArrayList<>();
        for (LNode cur = build(arr); cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
