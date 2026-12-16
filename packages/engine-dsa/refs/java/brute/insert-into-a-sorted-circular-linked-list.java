import java.util.*;

class BruteNode2 {
    int val;
    BruteNode2 next;
    BruteNode2(int val, BruteNode2 next) { this.val = val; this.next = next; }
}

class Solution {
    public int[] solve(int[] values, int insertVal) {
        BruteNode2 head = null, tail = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new BruteNode2(values[i], head);
            if (tail == null) tail = head;
        }
        if (tail != null) tail.next = head;
        List<Integer> arr = new ArrayList<>();
        if (head != null) {
            arr.add(head.val);
            for (BruteNode2 p = head.next; p != head; p = p.next) arr.add(p.val);
        }
        arr.add(insertVal);
        Collections.sort(arr);
        BruteNode2 first = null, last = null;
        for (int i = arr.size() - 1; i >= 0; i--) {
            first = new BruteNode2(arr.get(i), first);
            if (last == null) last = first;
        }
        last.next = first;
        List<Integer> out = new ArrayList<>();
        out.add(first.val);
        for (BruteNode2 p = first.next; p != first; p = p.next) out.add(p.val);
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
