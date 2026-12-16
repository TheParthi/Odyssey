import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int v) { val = v; }
}

class Solution {
    private SNode head = null;

    public Solution() {
    }

    private SNode[] tail() {
        SNode prev = null, last = head;
        while (last != null && last.next != null) {
            prev = last;
            last = last.next;
        }
        return new SNode[] { prev, last };
    }

    public void push(int x) {
        SNode last = tail()[1];
        SNode node = new SNode(x);
        if (last == null) head = node;
        else last.next = node;
    }

    public int top() {
        SNode last = tail()[1];
        return last == null ? -1 : last.val;
    }

    public int pop() {
        SNode[] t = tail();
        if (t[1] == null) return -1;
        if (t[0] != null) t[0].next = null;
        else head = null;
        return t[1].val;
    }

    public int size() {
        int n = 0;
        for (SNode c = head; c != null; c = c.next) n++;
        return n;
    }

    public boolean isEmpty() {
        return head == null;
    }
}
