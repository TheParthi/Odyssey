import java.util.*;

class Solution {
    static class Node { String[] rec; Node prev, next; Node(String[] r, Node p, Node n) { rec = r; prev = p; next = n; } }
    private Node head, tail;
    private int size;

    public Solution() {
    }

    public String count() {
        return String.valueOf(size);
    }

    public String addBack(String a1, String a2, String a3, String a4, int a5, String a6) {
        Node node = new Node(new String[] { a1, a2, a3, a4, String.valueOf(a5), a6 }, tail, null);
        if (tail == null) head = node; else tail.next = node;
        tail = node;
        size++;
        return "null";
    }

    public String addFront(String a1, String a2, String a3, String a4, int a5, String a6) {
        Node node = new Node(new String[] { a1, a2, a3, a4, String.valueOf(a5), a6 }, null, head);
        if (head == null) tail = node; else head.prev = node;
        head = node;
        size++;
        return "null";
    }

    public String[] printForward() {
        List<String> lines = new ArrayList<>();
        for (Node n = head; n != null; n = n.next) lines.add(String.join(",", n.rec));
        if (lines.isEmpty()) lines.add("EMPTY");
        return lines.toArray(new String[0]);
    }

    public String[] printReverse() {
        List<String> lines = new ArrayList<>();
        for (Node n = tail; n != null; n = n.prev) lines.add(String.join(",", n.rec));
        if (lines.isEmpty()) lines.add("EMPTY");
        return lines.toArray(new String[0]);
    }

    public String removeBack() {
        if (tail == null) return "UNDERFLOW";
        Node gone = tail;
        tail = gone.prev;
        if (tail == null) head = null; else tail.next = null;
        size--;
        return gone.rec[0];
    }

    public String removeFront() {
        if (head == null) return "UNDERFLOW";
        Node gone = head;
        head = gone.next;
        if (head == null) tail = null; else head.prev = null;
        size--;
        return gone.rec[0];
    }
}
