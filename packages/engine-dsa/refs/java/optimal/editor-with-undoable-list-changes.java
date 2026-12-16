import java.util.*;

class Solution {
    static class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }
    Node head = null;
    int count = 0;
    ArrayDeque<int[]> history = new ArrayDeque<>();

    public String[] solve(Op[] ops) {
        String[] out = new String[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op op = ops[i];
            if (op.op.equals("INSERT")) out[i] = insertNode(op.a1, op.a2);
            else if (op.op.equals("DELETE")) out[i] = deleteNode(op.a1);
            else if (op.op.equals("UNDO")) out[i] = undo();
            else out[i] = printList();
        }
        return out;
    }

    String insertNode(int i, int x) {
        if (i < 0 || i > count) return "INVALID";
        place(i, x);
        history.push(new int[] { 0, i, x });
        return "";
    }

    String deleteNode(int i) {
        if (i < 0 || i >= count) return "INVALID";
        int x = cut(i);
        history.push(new int[] { 1, i, x });
        return "";
    }

    String undo() {
        if (history.isEmpty()) return "EMPTY HISTORY";
        int[] last = history.pop();
        if (last[0] == 0) cut(last[1]); else place(last[1], last[2]);
        return "";
    }

    String printList() {
        StringBuilder sb = new StringBuilder();
        for (Node nd = head; nd != null; nd = nd.next) { if (sb.length() > 0) sb.append(' '); sb.append(nd.val); }
        return sb.toString();
    }

    void place(int i, int x) {
        if (i == 0) head = new Node(x, head);
        else {
            Node prev = head;
            for (int k = 1; k < i; k++) prev = prev.next;
            prev.next = new Node(x, prev.next);
        }
        count++;
    }

    int cut(int i) {
        int x;
        if (i == 0) { x = head.val; head = head.next; }
        else {
            Node prev = head;
            for (int k = 1; k < i; k++) prev = prev.next;
            x = prev.next.val;
            prev.next = prev.next.next;
        }
        count--;
        return x;
    }
}
